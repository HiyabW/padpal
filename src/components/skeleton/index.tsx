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

/** Stacked feed card: mirrors `userFeedCardDiv` inside FeedStack padding. */
export const FeedSkeleton = () => (
  <div
    className="pp-skeleton-feed-card userFeedCardDiv"
    role="status"
    aria-live="polite"
    aria-busy="true"
    aria-label="Loading profiles"
  >
    <div className="pp-skeleton-feed-card__scroll userFeedCardScroll">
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
);

/**
 * Matches list skeleton — reuses Chat panel/list layout classes so padding,
 * max-width, and row metrics match the loaded UI exactly.
 */
export const ChatSkeleton = () => (
  <div
    className="Chat__panel pp-skeleton-matches"
    role="status"
    aria-live="polite"
    aria-busy="true"
    aria-label="Loading matches"
  >
    {/*
      Include Chat__stage so Chat__list stays at 50% of a 200% stage
      (= full panel width), matching the loaded Matches layout.
    */}
    <div className="Chat__stage">
      <section className="Chat__list has-new-matches">
        <header className="Chat__header">
          <h1 className="Chat__title">
            <Skeleton className="pp-skeleton-matches__title" />
          </h1>
          <div className="ChatListSearch" aria-hidden="true">
            <Skeleton className="pp-skeleton-matches__search" variant="rounded" />
          </div>
        </header>

        <section className="MatchesStrip" aria-hidden="true">
          <p className="MatchesStrip__label">
            <Skeleton className="pp-skeleton-matches__label" />
          </p>
          <div className="MatchesStrip__row">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="MatchesStrip__item">
                <Skeleton
                  className="pp-skeleton-matches__avatar-lg"
                  variant="circle"
                  width="4.5rem"
                  height="4.5rem"
                />
                <Skeleton className="pp-skeleton-matches__strip-name" />
              </div>
            ))}
          </div>
        </section>

        <p className="Chat__sectionLabel">
          <Skeleton className="pp-skeleton-matches__label" />
        </p>

        <div className="Chat__conversations">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="ChatPreview pp-skeleton-matches__row">
              <span className="ChatPreview__unread" aria-hidden="true" />
              <Skeleton
                className="pp-skeleton-matches__avatar"
                variant="circle"
                width="4.25rem"
                height="4.25rem"
              />
              <div className="ChatPreview__body">
                <div className="ChatPreview__row">
                  <Skeleton className="pp-skeleton-matches__name" />
                  <Skeleton className="pp-skeleton-matches__time" />
                </div>
                <Skeleton className="pp-skeleton-matches__preview" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  </div>
);

/** Own/other profile card under page chrome (same card shell as feed). */
export const ViewProfileSkeleton = () => (
  <div
    className="pp-view-profile__card"
    role="status"
    aria-live="polite"
    aria-busy="true"
    aria-label="Loading profile"
  >
    <div className="pp-skeleton-feed-card userFeedCardDiv">
      <div className="pp-skeleton-feed-card__scroll userFeedCardScroll">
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
