import React, { useMemo, useState } from 'react';
import { useAuth } from '../../../../context/AuthContext';
import { appNavigate } from '../../../../navigation';
import { normalizeFeedImages } from '../../../../utils/feedImages';
import type { FeedImageEntry, FeedUser } from '../../../../types/feed';
import {
  ageFromBirthday,
  lifestyleTagsFromUser,
  sharedHobbyTags,
} from './tagLabels';
import './styles.css';

export type UserCardContentProps = {
  user: FeedUser;
  images: FeedImageEntry[];
  feedOrViewProfile?: string;
  isActive?: boolean;
  /** Current viewer hobbies — used for “You guys both like…” chips. */
  viewerHobbies?: string[];
};

/**
 * Home-feed / profile card body for KAN-9 (`home-feed.png`).
 * Real feed fields only — no sample copy, prompts, or socials unless present on the user.
 */
function UserCardContent({
  user,
  images,
  feedOrViewProfile = 'feed',
  viewerHobbies = [],
}: UserCardContentProps) {
  const { user: authUser } = useAuth();
  const currentUserId = authUser?.id;
  const [brokenSrcs, setBrokenSrcs] = useState<Record<string, true>>({});

  const safeImages = useMemo(() => {
    const normalized = normalizeFeedImages(images, user.email);
    return normalized.filter((entry) => {
      const src = entry.image;
      return Boolean(src) && !brokenSrcs[String(src)];
    });
  }, [images, user.email, brokenSrcs]);

  const hero = safeImages[0];
  const rest = safeImages.slice(1);
  const age = ageFromBirthday(user.age);
  const tags = useMemo(() => lifestyleTagsFromUser(user), [user]);
  const commonHobbies = useMemo(
    () => sharedHobbyTags(user.hobbies, viewerHobbies),
    [user.hobbies, viewerHobbies]
  );
  const isOwnProfile = Boolean(
    currentUserId && String(user._id) === String(currentUserId)
  );

  const markBroken = (src: string | undefined) => {
    if (!src) return;
    setBrokenSrcs((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  const nameLine = `${user.name ?? 'PadPal'}${age != null ? `, ${age}` : ''}`;

  return (
    <div className="pp-user-card">
      <div className="pp-user-card__hero">
        {hero?.image ? (
          <img
            className="pp-user-card__hero-img"
            src={hero.image}
            alt=""
            draggable={false}
            onError={() => markBroken(hero.image)}
          />
        ) : (
          <div className="pp-user-card__hero-fallback" aria-hidden="true" />
        )}
        <div className="pp-user-card__hero-fade" aria-hidden="true" />
        <div className="pp-user-card__hero-meta">
          <h2 className="pp-user-card__name">{nameLine}</h2>
        </div>
        {commonHobbies.length > 0 ? (
          <div className="pp-user-card__common">
            <span className="pp-user-card__common-label">You guys both like…</span>
            <div className="pp-user-card__common-tags">
              {commonHobbies.map((hobby) => (
                <span key={hobby} className="pp-user-card__common-tag">
                  # {hobby}
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <section className="pp-user-card__section">
        <div className="pp-user-card__section-head">
          <h3 className="pp-user-card__section-title">About Me</h3>
          {isOwnProfile && feedOrViewProfile !== 'feed' ? (
            <button
              type="button"
              className="pp-user-card__edit"
              onClick={() => appNavigate('/editProfile')}
            >
              Edit Profile
            </button>
          ) : null}
        </div>
        {user.bio ? <p className="pp-user-card__bio">{user.bio}</p> : null}
        {tags.length > 0 ? (
          <div className="pp-user-card__tags">
            {tags.map((tag) => (
              <span key={tag.key} className="pp-user-card__tag">
                {tag.label}
              </span>
            ))}
          </div>
        ) : null}
      </section>

      {rest.map((entry, index) => (
        <div key={`${entry.image}-${index}`} className="pp-user-card__photo">
          <img
            src={entry.image}
            alt=""
            draggable={false}
            onError={() => markBroken(entry.image)}
          />
        </div>
      ))}
    </div>
  );
}

export default UserCardContent;
