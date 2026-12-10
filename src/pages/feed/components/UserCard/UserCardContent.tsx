import React, { useMemo, useState } from 'react';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import { useAuth } from '../../../../context/AuthContext';
import { appNavigate } from '../../../../navigation';
import { normalizeFeedImages } from '../../../../utils/feedImages';
import type { FeedImageEntry, FeedUser } from '../../../../types/feed';
import {
  ageFromBirthday,
  hobbyChipLabel,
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

type SocialLink = { key: string; href: string; label: string };

function socialLinksFromUser(user: FeedUser): SocialLink[] {
  const links: SocialLink[] = [];
  const ig = user.instagram ?? user.instagramUrl;
  const x = user.twitter ?? user.x ?? user.twitterUrl;
  const tiktok = user.tiktok ?? user.tiktokUrl;
  if (typeof ig === 'string' && ig.trim()) {
    links.push({ key: 'ig', href: ig.trim(), label: 'Instagram' });
  }
  if (typeof x === 'string' && x.trim()) {
    links.push({ key: 'x', href: x.trim(), label: 'X' });
  }
  if (typeof tiktok === 'string' && tiktok.trim()) {
    links.push({
      key: 'tiktok',
      href: tiktok.trim(),
      label: 'TikTok',
    });
  }
  return links;
}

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
  const socials = useMemo(() => socialLinksFromUser(user), [user]);
  const isOwnProfile = Boolean(
    currentUserId && String(user._id) === String(currentUserId)
  );

  const markBroken = (src: string | undefined) => {
    if (!src) return;
    setBrokenSrcs((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  const nameLine = `${user.name ?? 'PadPal'}${age != null ? `, ${age}` : ''}`;

  const hasCommon = commonHobbies.length > 0;

  return (
    <div className="pp-user-card">
      <div className="pp-user-card__hero">
        <div className="pp-user-card__hero-media">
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
          <div className="pp-user-card__hero-footer">
            <div className="pp-user-card__hero-meta-row">
              <h2 className="pp-user-card__name">
                {nameLine}
                <PersonOutlineRoundedIcon
                  className="pp-user-card__name-icon"
                  fontSize="small"
                  aria-hidden
                />
              </h2>
              {socials.length > 0 ? (
                <div className="pp-user-card__socials">
                  {socials.map((s) => (
                    <a
                      key={s.key}
                      className="pp-user-card__social"
                      href={s.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={s.label}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {s.label.slice(0, 1)}
                    </a>
                  ))}
                </div>
              ) : null}
            </div>

            {hasCommon ? (
              <div className="pp-user-card__common">
                <span className="pp-user-card__common-label">
                  You guys both like...
                </span>
                <div className="pp-user-card__common-tags">
                  {commonHobbies.map((hobby) => (
                    <span key={hobby} className="pp-user-card__common-tag">
                      {hobbyChipLabel(hobby)}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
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
