import React, { useMemo } from 'react';
import { useAuth } from '../../../../context/AuthContext';
import { appNavigate } from '../../../../navigation';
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
 * Home-feed card body for KAN-9 (`home-feed.png`).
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
  const safeImages = useMemo(
    () => (images ?? []).filter((entry) => Boolean(entry?.image)),
    [images]
  );
  const hero = safeImages[0];
  const rest = safeImages.slice(1);
  const age = ageFromBirthday(user.age);
  const tags = useMemo(() => lifestyleTagsFromUser(user), [user]);
  const commonHobbies = useMemo(
    () => sharedHobbyTags(user.hobbies, viewerHobbies),
    [user.hobbies, viewerHobbies]
  );
  const isOwnProfile = Boolean(currentUserId && user._id === currentUserId);

  return (
    <div className="pp-user-card">
      {hero?.image ? (
        <div className="pp-user-card__hero">
          <img
            className="pp-user-card__hero-img"
            src={hero.image}
            alt=""
            draggable={false}
          />
          <div className="pp-user-card__hero-fade" aria-hidden="true" />
          <div className="pp-user-card__hero-meta">
            <h2 className="pp-user-card__name">
              {user.name ?? 'PadPal'}
              {age != null ? `, ${age}` : ''}
            </h2>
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
      ) : null}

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
          <img src={entry.image} alt="" draggable={false} />
        </div>
      ))}
    </div>
  );
}

export default UserCardContent;
