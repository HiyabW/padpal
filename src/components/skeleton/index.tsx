import React, { type CSSProperties } from 'react';
import './styles.css';

type SkeletonVariant = 'rect' | 'circle' | 'pill' | 'rounded';

type SkeletonProps = {
  width?: string | number;
  height?: string | number;
  className?: string;
  variant?: SkeletonVariant;
  style?: CSSProperties;
  'aria-label'?: string;
};

/**
 * Base shimmer block — grey placeholder with a moving gradient sweep.
 */
export const Skeleton = ({
  width,
  height,
  className = '',
  variant = 'rect',
  style,
  'aria-label': ariaLabel,
}: SkeletonProps) => {
  const variantClass =
    variant === 'circle'
      ? 'pp-skeleton--circle'
      : variant === 'pill'
        ? 'pp-skeleton--pill'
        : variant === 'rounded'
          ? 'pp-skeleton--rounded'
          : '';

  return (
    <span
      className={`pp-skeleton ${variantClass} ${className}`.trim()}
      style={{ width, height, ...style }}
      aria-hidden={ariaLabel ? undefined : true}
      aria-label={ariaLabel}
      role={ariaLabel ? 'status' : undefined}
    />
  );
};

/** Stacked feed card: 4:5 hero + About + photo/prompt blocks (KAN-9 / KAN-57). */
export const FeedSkeleton = () => (
  <div
    className="pp-skeleton-feed"
    role="status"
    aria-live="polite"
    aria-busy="true"
    aria-label="Loading profiles"
  >
    <div className="pp-skeleton-feed-card">
      <div className="pp-skeleton-feed-card__scroll">
        <div className="pp-skeleton-feed-card__hero">
          <Skeleton className="pp-skeleton-feed-card__hero-media" />
          <div className="pp-skeleton-feed-card__hero-overlay">
            <Skeleton className="pp-skeleton-feed-card__name" />
            <Skeleton className="pp-skeleton-feed-card__budget" />
          </div>
          <Skeleton
            className="pp-skeleton-feed-card__share"
            variant="circle"
            width="2.75rem"
            height="2.75rem"
          />
        </div>

        <section className="pp-skeleton-feed-card__section">
          <Skeleton className="pp-skeleton-feed-card__section-title" />
          <Skeleton className="pp-skeleton-feed-card__bio" />
          <Skeleton className="pp-skeleton-feed-card__bio pp-skeleton-feed-card__bio--short" />
          <div className="pp-skeleton-feed-card__tags">
            <Skeleton className="pp-skeleton-feed-card__tag" variant="pill" />
            <Skeleton className="pp-skeleton-feed-card__tag" variant="pill" />
            <Skeleton className="pp-skeleton-feed-card__tag" variant="pill" />
          </div>
        </section>

        <Skeleton className="pp-skeleton-feed-card__photo" />

        <section className="pp-skeleton-feed-card__prompt">
          <Skeleton className="pp-skeleton-feed-card__prompt-title" />
          <Skeleton className="pp-skeleton-feed-card__bio" />
          <Skeleton className="pp-skeleton-feed-card__bio pp-skeleton-feed-card__bio--short" />
        </section>
      </div>
    </div>
  </div>
);

/** Matches list: search + new matches strip + message rows. */
export const ChatSkeleton = () => (
  <div
    className="pp-skeleton-matches"
    role="status"
    aria-live="polite"
    aria-busy="true"
    aria-label="Loading matches"
  >
    <Skeleton className="pp-skeleton-matches__title" />
    <Skeleton className="pp-skeleton-matches__search" variant="rounded" />

    <Skeleton className="pp-skeleton-matches__label" />
    <div className="pp-skeleton-matches__strip">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="pp-skeleton-matches__strip-item">
          <Skeleton variant="circle" width="4.5rem" height="4.5rem" />
          <Skeleton className="pp-skeleton-matches__strip-name" />
        </div>
      ))}
    </div>

    <Skeleton className="pp-skeleton-matches__label" />
    <div className="pp-skeleton-matches__list">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="pp-skeleton-matches__row">
          <Skeleton variant="circle" width="4.25rem" height="4.25rem" />
          <div className="pp-skeleton-matches__row-body">
            <div className="pp-skeleton-matches__row-top">
              <Skeleton className="pp-skeleton-matches__name" />
              <Skeleton className="pp-skeleton-matches__time" />
            </div>
            <Skeleton className="pp-skeleton-matches__preview" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

/** Own/other profile card under page chrome (stacked UserCard). */
export const ViewProfileSkeleton = () => (
  <div
    className="pp-skeleton-view-profile"
    role="status"
    aria-live="polite"
    aria-busy="true"
    aria-label="Loading profile"
  >
    <div className="pp-skeleton-feed-card pp-skeleton-feed-card--profile">
      <div className="pp-skeleton-feed-card__scroll">
        <div className="pp-skeleton-feed-card__hero">
          <Skeleton className="pp-skeleton-feed-card__hero-media" />
          <div className="pp-skeleton-feed-card__hero-overlay">
            <Skeleton className="pp-skeleton-feed-card__name" />
            <Skeleton className="pp-skeleton-feed-card__budget" />
          </div>
        </div>

        <section className="pp-skeleton-feed-card__section">
          <div className="pp-skeleton-feed-card__section-head">
            <Skeleton className="pp-skeleton-feed-card__section-title" />
            <Skeleton className="pp-skeleton-feed-card__edit" variant="pill" />
          </div>
          <Skeleton className="pp-skeleton-feed-card__bio" />
          <Skeleton className="pp-skeleton-feed-card__bio pp-skeleton-feed-card__bio--short" />
          <div className="pp-skeleton-feed-card__tags">
            <Skeleton className="pp-skeleton-feed-card__tag" variant="pill" />
            <Skeleton className="pp-skeleton-feed-card__tag" variant="pill" />
            <Skeleton className="pp-skeleton-feed-card__tag" variant="pill" />
          </div>
        </section>

        <Skeleton className="pp-skeleton-feed-card__photo" />

        <section className="pp-skeleton-feed-card__prompt">
          <Skeleton className="pp-skeleton-feed-card__prompt-title" />
          <Skeleton className="pp-skeleton-feed-card__bio" />
        </section>
      </div>
    </div>
  </div>
);

/** Edit profile form (kept for sheets / future routes). */
export const EditProfileSkeleton = () => (
  <div
    className="pp-skeleton-edit-profile"
    role="status"
    aria-live="polite"
    aria-busy="true"
    aria-label="Loading edit profile"
  >
    <div className="pp-skeleton-edit-profile__header">
      <Skeleton
        className="pp-skeleton-edit-profile__back"
        variant="circle"
        width="2rem"
        height="2rem"
      />
      <Skeleton className="pp-skeleton-edit-profile__title" />
      <Skeleton
        className="pp-skeleton-edit-profile__save"
        variant="pill"
        width="4rem"
        height="2rem"
      />
    </div>
    <div className="pp-skeleton-edit-profile__photos">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="pp-skeleton-edit-profile__photo" variant="rounded" />
      ))}
    </div>
    <div className="pp-skeleton-edit-profile__fields">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="pp-skeleton-edit-profile__field">
          <Skeleton className="pp-skeleton-edit-profile__label" />
          <Skeleton className="pp-skeleton-edit-profile__input" variant="rounded" />
        </div>
      ))}
    </div>
  </div>
);

export default Skeleton;
