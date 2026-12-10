import React, { type CSSProperties } from "react";
import "./styles.css";

type SkeletonVariant = "rect" | "circle" | "pill" | "rounded";

type SkeletonProps = {
  width?: string | number;
  height?: string | number;
  className?: string;
  variant?: SkeletonVariant;
  style?: CSSProperties;
  "aria-label"?: string;
};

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
}: SkeletonProps) => {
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
  <div className="pp-skeleton-matches" role="status" aria-label="Loading chats">
    <Skeleton width="42%" height="2rem" style={{ marginBottom: "1.25rem" }} />
    <Skeleton width="28%" height="0.9rem" style={{ marginBottom: "0.85rem" }} />
    <div className="pp-skeleton-matches__strip">
      {[0, 1, 2, 3, 4].map((i) => (
        <div className="pp-skeleton-matches__strip-item" key={i}>
          <Skeleton variant="circle" width="3.75rem" height="3.75rem" />
          <Skeleton width="3.25rem" height="0.7rem" />
        </div>
      ))}
    </div>
    <div className="pp-skeleton-matches__list">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div className="pp-skeleton-matches__row" key={i}>
          <Skeleton variant="circle" width="3.25rem" height="3.25rem" />
          <div className="pp-skeleton-matches__row-text">
            <Skeleton width="36%" height="1rem" />
            <Skeleton width="78%" height="0.85rem" />
          </div>
        </div>
      ))}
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

export default Skeleton;
