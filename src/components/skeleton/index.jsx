import React from "react";
import "./styles.css";

/**
 * Base shimmer block — grey placeholder with a moving gradient sweep.
 */
export const Skeleton = ({
  width,
  height,
  className = "",
  variant = "rect",
  style,
  "aria-label": ariaLabel,
}) => {
  const variantClass =
    variant === "circle"
      ? "pp-skeleton--circle"
      : variant === "pill"
        ? "pp-skeleton--pill"
        : variant === "rounded"
          ? "pp-skeleton--rounded"
          : "";

  return (
    <span
      className={`pp-skeleton ${variantClass} ${className}`.trim()}
      style={{ width, height, ...style }}
      aria-hidden={ariaLabel ? undefined : true}
      aria-label={ariaLabel}
      role={ariaLabel ? "status" : undefined}
    />
  );
};

export const FeedSkeleton = () => (
  <div
    className="pp-skeleton-screen pp-skeleton-screen--fill"
    role="status"
    aria-label="Loading candidates"
  >
    <div className="pp-skeleton-feed-card">
      <Skeleton className="pp-skeleton-feed-card__media" variant="rounded" />
      <div className="pp-skeleton-feed-card__body">
        <Skeleton width="70%" height="3rem" />
        <Skeleton width="40%" height="1.25rem" />
        <div className="pp-skeleton-feed-card__meta">
          <Skeleton width="90%" height="1rem" />
          <Skeleton width="80%" height="1rem" />
          <Skeleton width="85%" height="1rem" />
          <Skeleton width="60%" height="1rem" />
          <Skeleton width="75%" height="1rem" style={{ marginTop: "1rem" }} />
          <Skeleton width="70%" height="1rem" />
        </div>
        <Skeleton
          width="100%"
          height="2.5rem"
          variant="pill"
          style={{ marginTop: "auto" }}
        />
      </div>
    </div>
  </div>
);

export const ViewProfileSkeleton = () => (
  <div
    className="pp-skeleton-screen pp-skeleton-screen--fill"
    role="status"
    aria-label="Loading user profile"
  >
    <div className="pp-skeleton-feed-card">
      <Skeleton className="pp-skeleton-feed-card__media" variant="rounded" />
      <div className="pp-skeleton-feed-card__body">
        <Skeleton width="65%" height="2.5rem" />
        <Skeleton width="35%" height="1.1rem" />
        <div className="pp-skeleton-feed-card__meta">
          <Skeleton width="90%" height="1rem" />
          <Skeleton width="80%" height="1rem" />
          <Skeleton width="70%" height="1rem" />
          <Skeleton width="85%" height="1rem" />
        </div>
      </div>
    </div>
  </div>
);

export const ChatSkeleton = () => (
  <div
    className="pp-skeleton-chat"
    role="status"
    aria-label="Loading chats"
  >
    <div className="pp-skeleton-chat__panel">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div className="pp-skeleton-chat__row" key={i}>
          <Skeleton variant="circle" width="3.25rem" height="3.25rem" />
          <div className="pp-skeleton-chat__row-text">
            <Skeleton width="45%" height="1rem" />
            <Skeleton width="80%" height="0.85rem" />
          </div>
        </div>
      ))}
    </div>
    <div className="pp-skeleton-chat__panel pp-skeleton-chat__room">
      <div className="pp-skeleton-chat__row">
        <Skeleton variant="circle" width="2.75rem" height="2.75rem" />
        <Skeleton width="30%" height="1.1rem" />
      </div>
      <div className="pp-skeleton-chat__messages">
        <Skeleton
          className="pp-skeleton-chat__bubble"
          width="55%"
          height="2.5rem"
          variant="rounded"
        />
        <Skeleton
          className="pp-skeleton-chat__bubble pp-skeleton-chat__bubble--self"
          width="45%"
          height="2.5rem"
          variant="rounded"
        />
        <Skeleton
          className="pp-skeleton-chat__bubble"
          width="60%"
          height="3.25rem"
          variant="rounded"
        />
        <Skeleton
          className="pp-skeleton-chat__bubble pp-skeleton-chat__bubble--self"
          width="40%"
          height="2.5rem"
          variant="rounded"
        />
      </div>
      <Skeleton width="100%" height="3rem" variant="rounded" />
    </div>
  </div>
);

export const EditProfileSkeleton = () => (
  <div
    className="pp-skeleton-screen pp-skeleton-screen--fill"
    role="status"
    aria-label="Loading profile editor"
  >
    <div className="pp-skeleton-edit">
      <Skeleton width="55%" height="2.25rem" />
      <div className="pp-skeleton-edit__photos">
        <Skeleton variant="rounded" />
        <Skeleton variant="rounded" />
        <Skeleton variant="rounded" />
      </div>
      <Skeleton width="30%" height="1rem" style={{ alignSelf: "center" }} />
      <div className="pp-skeleton-edit__fields">
        {[0, 1, 2, 3, 4].map((i) => (
          <div className="pp-skeleton-edit__field" key={i}>
            <Skeleton width="80%" height="1rem" />
            <Skeleton width="100%" height="2.5rem" variant="rounded" />
          </div>
        ))}
      </div>
      <Skeleton
        width="8rem"
        height="2.75rem"
        variant="pill"
        style={{ alignSelf: "flex-end" }}
      />
    </div>
  </div>
);

export const SignInSkeleton = () => (
  <div
    className="pp-skeleton-signin"
    role="status"
    aria-label="Signing in"
  >
    <div className="pp-skeleton-signin__header">
      <Skeleton width="40%" height="2rem" />
      <Skeleton width="70%" height="1rem" />
    </div>
    <div className="pp-skeleton-signin__fields">
      <Skeleton width="100%" height="3rem" variant="rounded" />
      <Skeleton width="100%" height="3rem" variant="rounded" />
      <Skeleton width="100%" height="3rem" variant="pill" />
      <Skeleton
        width="50%"
        height="1rem"
        style={{ alignSelf: "center", marginTop: "0.5rem" }}
      />
    </div>
  </div>
);

export const SurveySaveSkeleton = () => (
  <div
    className="pp-skeleton-screen pp-skeleton-screen--fill"
    role="status"
    aria-label="Saving survey"
  >
    <div className="pp-skeleton-survey">
      <Skeleton width="50%" height="1.5rem" style={{ alignSelf: "center" }} />
      <Skeleton width="100%" height="10rem" variant="rounded" />
      <Skeleton width="90%" height="1rem" />
      <Skeleton width="80%" height="1rem" />
      <Skeleton width="70%" height="1rem" />
      <Skeleton
        width="100%"
        height="2.75rem"
        variant="pill"
        style={{ marginTop: "0.5rem" }}
      />
    </div>
  </div>
);

export default Skeleton;
